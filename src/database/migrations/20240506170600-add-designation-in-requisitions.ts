'use strict';

module.exports = {
  up: async (queryInterface: any, Sequelize: any) => {
    // Add designation column
    await queryInterface.addColumn('Requisitions', 'designation', {
      type: Sequelize.STRING,
      allowNull: false,
      defaultValue: '',
    });
  },

  down: async (queryInterface: any, Sequelize: any) => {
    // Remove designation column
    await queryInterface.removeColumn('Requisitions', 'designation');
  },
};
