'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  up: async (queryInterface: any, Sequelize: any) => {
    // Add joinedApplications column
    await queryInterface.addColumn('Requisitions', 'joinedApplications', {
      type: Sequelize.ARRAY(Sequelize.INTEGER),
      allowNull: false,
      defaultValue: [],
    });
  },

  down: async (queryInterface: any, Sequelize: any) => {
    // Remove joinedApplications column
    await queryInterface.removeColumn('Requisitions', 'joinedApplications');
  },
};
