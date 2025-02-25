'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  up: async (queryInterface: any, Sequelize: any) => {
    // Add tags column
    await queryInterface.addColumn('Candidates', 'tags', {
      type: Sequelize.ARRAY(Sequelize.STRING),
      allowNull: false,
      defaultValue: [],
    });
    await queryInterface.addColumn('Applications', 'tags', {
      type: Sequelize.ARRAY(Sequelize.STRING),
      allowNull: false,
      defaultValue: [],
    });
  },

  down: async (queryInterface: any, Sequelize: any) => {
    // Remove tags column
    await queryInterface.removeColumn('Candidates', 'tags');
    await queryInterface.removeColumn('Applications', 'tags');
  },
};
