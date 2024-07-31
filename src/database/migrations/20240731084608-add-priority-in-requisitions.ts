'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  up: async (queryInterface: any, Sequelize: any) => {
    // Add priority column
    await queryInterface.addColumn('Requisitions', 'priority', {
      type: Sequelize.INTEGER,
      allowNull: false,
      defaultValue: 1,
    });
  },

  down: async (queryInterface: any, Sequelize: any) => {
    // Remove priority column
    await queryInterface.removeColumn('Requisitions', 'priority');
  },
};
